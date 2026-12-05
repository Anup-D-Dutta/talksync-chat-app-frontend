import SearchInput from "../common/SearchInput";

const FriendSearch = ({ value, onSearch }) => (
    <div className="px-4 pb-3">
        <SearchInput value={value} onChange={onSearch} placeholder="Search friends" />
    </div>
);

export default FriendSearch;
